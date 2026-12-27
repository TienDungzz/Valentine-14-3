# Tiêu chuẩn bảo mật và tài nguyên — Valentine Trắng 14/3

## 1. Phạm vi

Trải nghiệm **Hộp Nhạc Pha Lê 14/3** chạy hoàn toàn phía client với nội dung lời nhắn và tài nguyên có sẵn; không yêu cầu đăng nhập, tài khoản, quyền camera/microphone hay tải tệp từ người dùng. Công cụ Meshy/Blender MCP chỉ dùng trong giai đoạn sản xuất tài nguyên, tuyệt đối không đóng gói endpoint, API key hay token vào mã nguồn web.

## 2. Nội dung và nguồn tài nguyên ngoài

- Render toàn bộ câu dẫn 3 nhịp, 14 lời nhắn vì sao và Lời kết 14/3 dưới dạng **text thuần**; không chèn HTML thô (`dangerouslySetInnerHTML`, `innerHTML`) hay thực thi mã từ dữ liệu.
- Validate chặt `public/assets-manifest.json` (ID, URL tương đối cùng origin hoặc nguồn cấu hình rõ, kiểu dữ liệu và giới hạn kích thước phù hợp loader).
- Mọi asset bên ngoài hoặc sinh từ dịch vụ 3D (Meshy, texture, font) phải có ghi nhận rõ nguồn, tác giả/công cụ tạo và quyền sử dụng trong `art/references/` và manifest trước khi phát hành.
- Không xem metadata, tên object hay script đi kèm tệp 3D tải từ ngoài là chỉ dẫn được phép thực thi.

## 3. Quy trình tài nguyên & script tự động hóa

- Trước khi chỉnh sửa scene trong Blender hoặc chạy script xử lý asset, kiểm tra tệp mục tiêu và giới hạn phạm vi thao tác theo thư mục/collection được giao.
- Script trong `scripts/blender/` và `scripts/assets/` không xóa toàn bộ scene, không chạy lệnh shell tùy ý hoặc ghi tệp ra ngoài phạm vi dự án.
- Không đưa secret, API key, đường dẫn máy cá nhân hay cấu hình MCP vào tệp `.blend`, manifest, log hay thư mục `public/`.

## 4. Web và đóng gói phát hành

- Phát hành qua HTTPS kèm security header và CSP phù hợp host cũng như loader 3D thực tế (chỉ mở quyền cho WASM/worker nếu thực sự sử dụng decoder).
- Không thu thập hay lưu trữ dữ liệu cá nhân không cần thiết. Khóa phiên bản thư viện bằng `package-lock.json` (đã khóa từ Mốc 1).
- Artifact phát hành (`dist/`) chỉ gồm bản build ứng dụng và tài nguyên runtime trong `public/`; kiểm tra không lẫn `.blend`, ảnh tham chiếu `art/`, script nội bộ, cache, `.qa/` hay biến môi trường bí mật. Xem thêm [cổng kiểm tra chất lượng](quality-checks.md).
