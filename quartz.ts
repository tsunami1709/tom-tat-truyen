import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { componentRegistry } from "./quartz/components/registry"

// Danh sách trang trong thư mục: thư mục con trước, rồi xếp theo tên, số theo thứ tự số
// (Chương 1–50, 51–100, 101–150… thay vì theo ngày sửa).
const soTheoThuTu = new Intl.Collator("vi", { numeric: true, sensitivity: "base" })
const laThuMuc = (slug?: string) => !!slug && slug.endsWith("/index")
componentRegistry.setOptionOverrides("@quartz-community/folder-page", {
  sort: (f1: any, f2: any) => {
    const a = laThuMuc(f1.slug), b = laThuMuc(f2.slug)
    if (a !== b) return a ? -1 : 1
    return soTheoThuTu.compare(f1.frontmatter?.title ?? "", f2.frontmatter?.title ?? "")
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
