/** Static export, served from the portfolio site at /coach (GitHub Pages). */
const basePath = process.env.BASE_PATH ?? "/coach";
export default {
  output: "export",
  basePath,
  images: { unoptimized: true },
  trailingSlash: true,
};
