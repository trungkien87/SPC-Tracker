# Các phiên bản đã phát hành

Mỗi thư mục có file HTML để dùng và toàn bộ source của đúng bản đó. Nội dung thay đổi ghi ở [CHANGELOG.md](../CHANGELOG.md).

| Phiên bản | Ngày       | Commit    | File dùng                             | Source                                        |
| --------- | ---------- | --------- | ------------------------------------- | --------------------------------------------- |
| 0.8.0     | 2027-01-02 | `eff3bf8` | [HTML](v0.8.0/spc-tracker-0.8.0.html) | [Source](v0.8.0/spc-tracker-0.8.0-source.zip) |
| 0.7.1     | 2027-01-02 | `f14503d` | [HTML](v0.7.1/spc-tracker-0.7.1.html) | [Source](v0.7.1/spc-tracker-0.7.1-source.zip) |
| 0.7.0     | 2027-01-02 | `f5737df` | [HTML](v0.7.0/spc-tracker-0.7.0.html) | [Source](v0.7.0/spc-tracker-0.7.0-source.zip) |
| 0.6.0     | 2027-01-02 | `dac228e` | [HTML](v0.6.0/spc-tracker-0.6.0.html) | [Source](v0.6.0/spc-tracker-0.6.0-source.zip) |
| 0.5.0     | 2027-01-02 | `de2b8ac` | [HTML](v0.5.0/spc-tracker-0.5.0.html) | [Source](v0.5.0/spc-tracker-0.5.0-source.zip) |
| 0.4.2     | 2027-01-01 | `7ca6362` | [HTML](v0.4.2/spc-tracker-0.4.2.html) | [Source](v0.4.2/spc-tracker-0.4.2-source.zip) |
| 0.4.1     | 2027-01-01 | `a54d355` | [HTML](v0.4.1/spc-tracker-0.4.1.html) | [Source](v0.4.1/spc-tracker-0.4.1-source.zip) |
| 0.4.0     | 2027-01-01 | `f366213` | [HTML](v0.4.0/spc-tracker-0.4.0.html) | [Source](v0.4.0/spc-tracker-0.4.0-source.zip) |
| 0.3.1     | 2027-01-01 | `eac9cf3` | [HTML](v0.3.1/spc-tracker-0.3.1.html) | [Source](v0.3.1/spc-tracker-0.3.1-source.zip) |
| 0.3.0     | 2027-01-01 | `de44ef9` | [HTML](v0.3.0/spc-tracker-0.3.0.html) | [Source](v0.3.0/spc-tracker-0.3.0-source.zip) |
| 0.2.0     | 2027-01-01 | `3d3d6fa` | [HTML](v0.2.0/spc-tracker-0.2.0.html) | [Source](v0.2.0/spc-tracker-0.2.0-source.zip) |
| 0.1.0     | 2027-01-01 | `48bf71d` | [HTML](v0.1.0/spc-tracker-0.1.0.html) | [Source](v0.1.0/spc-tracker-0.1.0-source.zip) |
| 0.0.2     | 2027-01-01 | `0d04e11` | [HTML](v0.0.2/spc-tracker-0.0.2.html) | [Source](v0.0.2/spc-tracker-0.0.2-source.zip) |
| 0.0.1     | 2027-01-01 | `ce7f063` | [HTML](v0.0.1/spc-tracker-0.0.1.html) | [Source](v0.0.1/spc-tracker-0.0.1-source.zip) |

`SHA256SUMS` là mã kiểm của từng file. Kiểm tra sau khi tải:

```bash
cd releases && sha256sum -c SHA256SUMS
```

Thêm một phiên bản sau khi đã commit bản phát hành (script build lại từ source và chỉ lưu khi HTML trùng khớp):

```bash
node scripts/archive.js
```
