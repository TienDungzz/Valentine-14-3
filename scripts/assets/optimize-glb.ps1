param(
  [string]$InputDir = '.qa\models',
  [string]$OutputDir = 'public\models\music-box'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

function Get-JpegCodec {
  return [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' } |
    Select-Object -First 1
}

function Resize-ImageToJpegBytes([byte[]]$imageBytes, [int]$targetSize, [long]$quality) {
  $inStream = New-Object System.IO.MemoryStream(, $imageBytes)
  $srcBmp = [System.Drawing.Bitmap]::FromStream($inStream)
  $w = [math]::Min($targetSize, $srcBmp.Width)
  $h = [math]::Min($targetSize, $srcBmp.Height)

  $dstBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($dstBmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.DrawImage($srcBmp, 0, 0, $w, $h)
  $g.Dispose()

  $outStream = New-Object System.IO.MemoryStream
  $codec = Get-JpegCodec
  $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality,
    $quality
  )
  $dstBmp.Save($outStream, $codec, $encParams)

  $result = $outStream.ToArray()
  $outStream.Dispose()
  $dstBmp.Dispose()
  $srcBmp.Dispose()
  $inStream.Dispose()
  return ,$result
}

function Pad-To4Bytes([byte[]]$data, [byte]$padByte) {
  $rem = $data.Length % 4
  if ($rem -eq 0) { return ,$data }
  $pad = 4 - $rem
  $out = New-Object byte[] ($data.Length + $pad)
  [System.Buffer]::BlockCopy($data, 0, $out, 0, $data.Length)
  for ($i = $data.Length; $i -lt $out.Length; $i++) { $out[$i] = $padByte }
  return ,$out
}

function Optimize-Glb([string]$srcFile, [string]$dstFile, [int]$maxTexSize) {
  $raw = [System.IO.File]::ReadAllBytes($srcFile)
  $jsonLen = [System.BitConverter]::ToUInt32($raw, 12)
  $jsonText = [System.Text.Encoding]::UTF8.GetString($raw, 20, $jsonLen)
  $gltf = $jsonText | ConvertFrom-Json

  $binHeaderOff = 20 + $jsonLen
  $binLen = [System.BitConverter]::ToUInt32($raw, $binHeaderOff)
  $binDataOff = $binHeaderOff + 8

  # Identify which bufferViews belong to embedded images
  $imageBvMap = @{}
  for ($i = 0; $i -lt $gltf.images.Count; $i++) {
    $bvIdx = [int]$gltf.images[$i].bufferView
    $imageBvMap[$bvIdx] = $i
  }

  # Rebuild binary buffer preserving all non-image bufferViews byte-for-byte
  $newBinStream = New-Object System.IO.MemoryStream
  for ($bvIdx = 0; $bvIdx -lt $gltf.bufferViews.Count; $bvIdx++) {
    $bv = $gltf.bufferViews[$bvIdx]
    $oldOff = if ($null -ne $bv.PSObject.Properties['byteOffset']) { [int]$bv.byteOffset } else { 0 }
    $oldLen = [int]$bv.byteLength

    # Align each bufferView to 4 bytes
    while (($newBinStream.Position % 4) -ne 0) {
      $newBinStream.WriteByte(0)
    }
    $newOff = [int]$newBinStream.Position

    if ($imageBvMap.ContainsKey($bvIdx)) {
      $imgIdx = $imageBvMap[$bvIdx]
      $imgBytes = New-Object byte[] $oldLen
      [System.Buffer]::BlockCopy($raw, $binDataOff + $oldOff, $imgBytes, 0, $oldLen)
      # Higher quality (94) for normal/metallicRoughness, 90 for baseColor
      $quality = if ($imgIdx -eq 0) { [long]90 } else { [long]94 }
      $optBytes = Resize-ImageToJpegBytes $imgBytes $maxTexSize $quality
      $newBinStream.Write($optBytes, 0, $optBytes.Length)
      $bv.byteOffset = $newOff
      $bv.byteLength = $optBytes.Length
      $gltf.images[$imgIdx].mimeType = 'image/jpeg'
    } else {
      $newBinStream.Write($raw, $binDataOff + $oldOff, $oldLen)
      if ($null -ne $bv.PSObject.Properties['byteOffset']) {
        $bv.byteOffset = $newOff
      } else {
        $bv | Add-Member -NotePropertyName 'byteOffset' -NotePropertyValue $newOff
      }
    }
  }

  $newBinRaw = $newBinStream.ToArray()
  $newBinStream.Dispose()
  $newBinPadded = Pad-To4Bytes $newBinRaw 0
  $gltf.buffers[0].byteLength = $newBinPadded.Length

  $newJsonText = $gltf | ConvertTo-Json -Depth 32 -Compress
  $newJsonRaw = [System.Text.Encoding]::UTF8.GetBytes($newJsonText)
  $newJsonPadded = Pad-To4Bytes $newJsonRaw 0x20

  $totalLen = 12 + 8 + $newJsonPadded.Length + 8 + $newBinPadded.Length
  $outStream = New-Object System.IO.MemoryStream($totalLen)
  $writer = New-Object System.IO.BinaryWriter($outStream)

  # GLB Header: magic "glTF", version 2, totalLength
  $writer.Write([uint32]0x46546C67)
  $writer.Write([uint32]2)
  $writer.Write([uint32]$totalLen)

  # JSON Chunk
  $writer.Write([uint32]$newJsonPadded.Length)
  $writer.Write([uint32]0x4E4F534A)
  $writer.Write([byte[]]$newJsonPadded)

  # BIN Chunk
  $writer.Write([uint32]$newBinPadded.Length)
  $writer.Write([uint32]0x004E4942)
  $writer.Write([byte[]]$newBinPadded)

  $writer.Flush()
  [System.IO.File]::WriteAllBytes($dstFile, $outStream.ToArray())
  $writer.Dispose()
  $outStream.Dispose()

  $oldMB = [math]::Round($raw.Length / 1MB, 2)
  $newKB = [math]::Round($totalLen / 1KB, 1)
  Write-Output ("Optimized {0}: {1} MB -> {2} KB (maxTex={3}px)" -f (Split-Path $srcFile -Leaf), $oldMB, $newKB, $maxTexSize)
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$targets = @(
  @{ File = 'musicbox-base.glb'; MaxTex = 1024 },
  @{ File = 'crystal-rose.glb';  MaxTex = 1024 },
  @{ File = 'windup-key.glb';    MaxTex = 512  }
)

foreach ($t in $targets) {
  $src = Join-Path $InputDir $t.File
  if (Test-Path $src) {
    $dst = Join-Path $OutputDir $t.File
    Optimize-Glb $src $dst $t.MaxTex
  }
}
