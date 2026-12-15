import { FRAMEWORKS } from "@svgt/core/frameworks";
import { transform, type ExportType, type Framework } from "@svgt/core";

interface ComponentCodeParams {
  svg: string;
  framework: Framework;
  name: string;
  typescript?: boolean;
  exportType?: ExportType;
}

const toComponentName = (title: string) => {
  const name = title.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  return /^\d/.test(name) ? `Icon ${name}` : name;
};

export const getComponentCode = ({
  svg,
  framework,
  name,
  typescript = true,
  exportType,
}: ComponentCodeParams): string => {
  const output = { name: toComponentName(name), exportType };

  if (FRAMEWORKS[framework].typescriptOption) {
    return transform(svg, framework as Exclude<Framework, "vue" | "angular">, {
      typescript,
      output,
    });
  }

  return transform(svg, framework, { output });
};
