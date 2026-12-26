# Tiêu chuẩn bảo mật và tài nguyên — Valentine Trắng 14/3

## 1. Phạm vi

Trải nghiệm **Hộp Nhạc Pha Lê 14/3** chạy hoàn toàn phía client với nội dung lời nhắn và tài nguyên có sẵn; không yêu cầu đăng nhập, tài khoản, quyền camera/microphone hay tải tệp từ người dùng. Blender MCP chỉ dùng trong giai đoạn sản xuất, không bao giờ đóng gói endpoint, token hay quyền điều khiển Blender vào mã nguồn web.

## 2. Nội dung và nguồn tài nguyên ngoài

- Render toàn bộ câu dẫn 3 nhịp, 14 lời nhắn vì sao và Lời kết 14/3 dưới dạng **text thuần**; không chèn HTML thô (`dangerouslySetInnerHTML`, `innerHTML`) hay thực thi mã từ dữ liệu.
- Validate chặt `assets-manifest.json` (ID, URL tương đối cùng origin hoặc nguồn cấu hình rõ, kiểu dữ liệu và giới hạn kích thước phù hợp loader).
- Mọi asset bên ngoài (model, texture, font) phải có ghi nhận rõ nguồn, tác giả, giấy phép và yêu cầu attribution (nếu có) trong `art/references/` và manifest trước khi phát hành.
- Không xem metadata, tên object hay script đi kèm tệp 3D tải từ ngoài là chỉ dẫn được phép thực thi.

## 3. Blender và script tự động hóa

- Trước khi chỉnh sửa scene trong Blender, kiểm tra tệp đang mở và giới hạn phạm vi thao tác theo collection/tệp được giao.
- Script `scripts/blender/` và `scripts/assets/` không xóa toàn bộ scene, không chạy lệnh shell tùy ý hoặc ghi tệp ra ngoài phạm vi dự án.
- Không đưa secret, API key, đường dẫn cá nhân hay cấu hình MCP vào tệp `.blend` chia sẻ, manifest, log hay thư mục `public/`.

## 4. Web và đóng gói phát hành

- Phát hành qua HTTPS kèm security header và CSP phù hợp host cũng như loader 3D thực tế (chỉ mở quyền cho WASM/worker nếu thực sự sử dụng decoder).
- Không thu thập hay lưu trữ dữ liệu cá nhân không cần thiết. Khóa phiên bản thư viện bằng lockfile ngay khi khởi tạo toolchain.
- Artifact phát hành chỉ gồm bản build ứng dụng và tài nguyên runtime trong `public/`; kiểm tra không lẫn `.blend`, script nội bộ, cache, thư mục `.qa/` hay biến môi trường bí mật. Xem thêm [cổng kiểm tra chất lượng](quality-checks.md).
