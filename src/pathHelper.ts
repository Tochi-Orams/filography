import path from "path";

export function getRelativePath(filePath: string) {
  const rootPath = process.cwd();

  return path.relative(rootPath, filePath);
}
