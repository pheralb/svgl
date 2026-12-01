import { transform, type Framework } from "@svgt/core";
import { FRAMEWORKS, FRAMEWORK_IDS } from "@svgt/core/frameworks";

export const isFramework = (value: string): value is Framework =>
  (FRAMEWORK_IDS as readonly string[]).includes(value);

const toComponentName = (fileName: string) => {
  const name = fileName
    .replace(/\.svg$/i, "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim();
  return /^\d/.test(name) ? `Icon ${name}` : name;
};

interface ComponentCodeParams {
  svg: string;
  framework: Framework;
  fileName: string;
  typescript: boolean;
}

export const getComponentCode = ({
  svg,
  framework,
  fileName,
  typescript,
}: ComponentCodeParams): string => {
  const output = { name: toComponentName(fileName) };

  if (FRAMEWORKS[framework].typescriptOption) {
    return transform(svg, framework as Exclude<Framework, "vue" | "angular">, {
      typescript,
      output,
    });
  }

  return transform(svg, framework, { output });
};
