# Tài liệu dự án Valentine Trắng 14/3

## Phạm vi hiện hành

Trải nghiệm web 3D kể chuyện cho ngày **Valentine Trắng (White Day — 14/3)** theo chủ đề **Hộp Nhạc Pha Lê — 3 Nhịp Lên Dây, 14 Vì Sao Trắng**:

Màn hình mở đầu **Hai cánh mở** (`14 · 03`) → **Cảnh 1**: Lên dây cót chiếc hộp nhạc pha lê trắng qua **3 nhịp** để hộp nhạc nở sáng và thả **14 vì sao trắng** lên bầu trời → **Chuyển cảnh**: Camera lùi ra thu nhỏ hộp nhạc và hướng lên vòm sao → **Cảnh 2**: Chạm vào từng ngôi sao trong **14 vì sao** (mỗi sao giữ 1 lời nhắn riêng, có đếm tiến độ `0/14 → 14/14`), mở đủ **14/14** sẽ kích hoạt **Lời kết đêm 14/3**.

- [Yêu cầu sản phẩm](product-requirements.md)
- [Bối cảnh, storyboard và 14 lời nhắn mẫu](scene-design.md)
- [Luồng trải nghiệm](user-flows.md)
- [Đặc tả UI/UX](ui-ux-spec.md)
- [Thiết kế kỹ thuật](technical-design.md)
- [Quy chuẩn code và BEM](coding-standards.md)
- [Cấu trúc thư mục](folder-structure.md)
- [Quy trình dựng mô hình bằng Blender MCP](blender-workflow.md)
- [Quyết định kiến trúc](architecture-decisions.md)
- [Tiêu chuẩn hiệu năng](performance-standards.md)
- [Tiêu chuẩn bảo mật và tài nguyên](security-standards.md)
- [Cổng kiểm tra chất lượng](quality-checks.md)
- [Kế hoạch triển khai](implementation-plan.md)
- [Chiến lược kiểm thử](testing-strategy.md)

## Tài liệu kế thừa (không áp dụng cho phạm vi mới)

[Frame authoring](frame-authoring-guide.md), [localization](localization.md), [theme](theme.md) và [deployment](deployment-guide.md) còn là tài liệu từ dự án photobooth cũ, chưa áp dụng cho phạm vi Valentine Trắng 14/3. Khi triển khai phần deploy hoặc mở rộng i18n sau này cần viết lại theo stack đã chọn; các lệnh checker/deploy cũ không được xem là đã tồn tại.

Home giữ layout **Hai cánh mở** theo thẩm mỹ trắng pha lê `14 · 03`; bố cục, responsive và tương tác xem tại [UI/UX](ui-ux-spec.md).
