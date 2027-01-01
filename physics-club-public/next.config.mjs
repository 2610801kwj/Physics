/** GitHub Pages 용 정적 내보내기. 프로젝트 페이지는 /저장소이름 이 basePath 가 됩니다. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};
