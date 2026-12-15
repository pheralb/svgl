<script lang="ts">
  import type { iSVG } from "@/types/svg";

  // Utils:
  import { cn } from "@/utils/cn";
  import { clipboard } from "@/utils/clipboard";
  import { getPrefixFromSvgUrl, prefixSvgIds } from "@/utils/prefixSvgIds";
  import { copyToClipboard as figmaCopyToClipboard } from "@/figma/copy-to-clipboard";
  import { settingsStore } from "@/stores/settings.store";

  // Icons:
  import XIcon from "@lucide/svelte/icons/x";
  import CopyIcon from "@lucide/svelte/icons/copy";
  import LoaderIcon from "@lucide/svelte/icons/loader";
  import ClipboardIcon from "@lucide/svelte/icons/clipboard";

  // UI Components:
  import { toast } from "svelte-sonner";
  import { Separator } from "@/components/ui/separator";
  import * as Tabs from "@/components/ui/tabs";
  import { Button, buttonVariants } from "@/components/ui/button";
  import * as Popover from "@/components/ui/popover";

  // CLIs:
  import CopyShadcnCommand from "@/components/svgs/copyShadcnCommand.svelte";

  // Templates:
  import type { Framework } from "@svgt/core";
  import { FRAMEWORKS } from "@svgt/core/frameworks";
  import { getSource } from "@/templates/getSource";
  import { getComponentCode } from "@/templates/getComponentCode";

  // SVGs:
  import Vue from "@/components/logos/vue.svelte";
  import React from "@/components/logos/react.svelte";
  import Astro from "@/components/logos/astro.svelte";
  import Svelte from "@/components/logos/svelte.svelte";
  import Shadcn from "@/components/logos/shadcn.svelte";
  import Angular from "@/components/logos/angular.svelte";
  import WebComponents from "@/components/logos/webComponents.svelte";

  // Props:
  interface Props {
    size?: number;
    iconStroke?: number;
    isInFigma?: boolean;
    isWordmarkSvg?: boolean;
    svgInfo: iSVG;
  }

  let {
    size = 24,
    iconStroke = 2,
    isInFigma = false,
    isWordmarkSvg = false,
    svgInfo,
  }: Props = $props();

  // States:
  let optionsOpen = $state<boolean>(false);
  let isLoading = $state<boolean>(false);
  let optimize = $derived($settingsStore.optimizeSvgs);

  const getSvgUrl = () => {
    let svgUrlToCopy;
    const dark = document.documentElement.classList.contains("dark");

    if (isWordmarkSvg) {
      const svgHasTheme = typeof svgInfo.wordmark !== "string";
      if (!svgHasTheme) {
        svgUrlToCopy =
          typeof svgInfo.wordmark === "string"
            ? svgInfo.wordmark
            : "Something went wrong. Couldn't copy the SVG.";
      }

      svgUrlToCopy =
        typeof svgInfo.wordmark !== "string"
          ? dark
            ? svgInfo.wordmark?.dark
            : svgInfo.wordmark?.light
          : svgInfo.wordmark;
    } else {
      const svgHasTheme = typeof svgInfo.route !== "string";
      if (!svgHasTheme) {
        svgUrlToCopy =
          typeof svgInfo.route === "string"
            ? svgInfo.route
            : "Something went wrong. Couldn't copy the SVG.";
      }
      svgUrlToCopy =
        typeof svgInfo.route !== "string"
          ? dark
            ? svgInfo.route.dark
            : svgInfo.route.light
          : svgInfo.route;
    }

    return svgUrlToCopy;
  };

  // Copy SVG to clipboard:
  const copyToClipboard = async () => {
    const svgUrlToCopy = getSvgUrl();
    optionsOpen = false;

    let content = await getSource({
      url: svgUrlToCopy,
      optimize,
    });

    if (svgUrlToCopy) {
      content = prefixSvgIds(content, getPrefixFromSvgUrl(svgUrlToCopy));
    }

    if (isInFigma) {
      figmaCopyToClipboard(content);
    }

    await clipboard(content);

    const category = Array.isArray(svgInfo.category)
      ? svgInfo.category.sort().join(" - ")
      : svgInfo.category;

    if (isInFigma) {
      toast.success("Ready to paste in Figma", {
        description: `${svgInfo.title} - ${category}`,
      });
      return;
    }

    if (isWordmarkSvg) {
      toast.success("Copied wordmark SVG to clipboard", {
        description: `${svgInfo.title} - ${category}`,
      });
      return;
    }

    toast.success("Copied to clipboard", {
      description: `${svgInfo.title} - ${category}`,
    });
  };

  // Copy SVG as a framework component (React, Vue, Svelte, Angular, Astro, Web Components):
  const copyAsComponent = async (framework: Framework, typescript = true) => {
    const svgUrlToCopy = getSvgUrl();
    optionsOpen = false;
    isLoading = true;

    try {
      let content = await getSource({
        url: svgUrlToCopy,
        optimize,
      });

      if (!content) {
        throw new Error("Failed to fetch the SVG content");
      }

      if (svgUrlToCopy) {
        content = prefixSvgIds(content, getPrefixFromSvgUrl(svgUrlToCopy));
      }

      const code = getComponentCode({
        svg: content,
        framework,
        name: svgInfo.title,
        typescript,
      });

      await clipboard(code);

      const category = Array.isArray(svgInfo.category)
        ? svgInfo.category.sort().join(" - ")
        : svgInfo.category;

      const { label, typescriptOption } = FRAMEWORKS[framework];
      const variant = typescriptOption
        ? ` ${framework === "react" ? (typescript ? "TSX" : "JSX") : typescript ? "TS" : "JS"}`
        : "";

      toast.success(`Copied as ${label}${variant} component`, {
        description: `${svgInfo.title} - ${category}`,
      });
    } catch (error) {
      console.error(`Error copying ${framework} component:`, error);
      toast.error(`Failed to copy ${FRAMEWORKS[framework].label} component`, {
        description: error instanceof Error ? error.message : undefined,
        duration: 5000,
      });
    } finally {
      isLoading = false;
    }
  };
</script>

<Popover.Root bind:open={optionsOpen}>
  <Popover.Trigger
    title="Copy SVG element as svg file, React TSX code, or React JSX code"
    class={cn(
      buttonVariants({
        variant: "ghost",
        size: "icon",
        class: "hover:bg-neutral-200",
      }),
    )}
  >
    {#if optionsOpen}
      <XIcon {size} strokeWidth={iconStroke} />
    {:else if isLoading}
      <LoaderIcon {size} strokeWidth={iconStroke} class="animate-spin" />
    {:else}
      <CopyIcon {size} strokeWidth={iconStroke} />
    {/if}
  </Popover.Trigger>
  <Popover.Content class="flex flex-col space-y-2 p-4" sideOffset={2}>
    <Tabs.Root value="source" class="flex w-full flex-col space-y-1">
      <Tabs.List
        class="flex h-auto w-auto flex-col space-y-2 space-x-0 border-0 md:h-9 md:flex-row md:space-y-0 md:space-x-1"
      >
        <div class="flex items-center space-x-1">
          <Tabs.Trigger value="source">Source</Tabs.Trigger>
          <Tabs.Trigger value="shadcn" title="shadcn/ui">
            <Shadcn size={20} />
          </Tabs.Trigger>
          <Tabs.Trigger value="web-component" title="Web Component">
            <WebComponents size={21} />
          </Tabs.Trigger>
          <Tabs.Trigger value="react" title="React">
            <React size={20} />
          </Tabs.Trigger>
          <Tabs.Trigger value="vue" title="Vue">
            <Vue size={20} />
          </Tabs.Trigger>
          <Tabs.Trigger value="svelte" title="Svelte">
            <Svelte size={20} />
          </Tabs.Trigger>
          <Tabs.Trigger value="angular" title="Angular">
            <Angular size={20} />
          </Tabs.Trigger>
          <Tabs.Trigger
            value="astro"
            title="Astro"
            class="text-black dark:text-white"
          >
            <Astro size={21} />
          </Tabs.Trigger>
        </div>
      </Tabs.List>
      <Separator class="block md:hidden" />
      <!-- Source -->
      <Tabs.Content value="source">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title={isWordmarkSvg
              ? "Copy wordmark SVG to clipboard"
              : "Copy SVG to clipboard"}
            onclick={() => copyToClipboard()}
          >
            <ClipboardIcon size={16} strokeWidth={2} />
            <span>Copy SVG</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- CLI -->
      <Tabs.Content value="shadcn">
        <section class="flex flex-col space-y-2">
          <CopyShadcnCommand svgTitle={svgInfo.title} />
        </section>
      </Tabs.Content>
      <!-- React -->
      <Tabs.Content value="react">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as React component"
            disabled={isLoading}
            onclick={() => copyAsComponent("react", true)}
          >
            <React size={18} />
            <span>Copy TSX</span>
          </Button>
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as React component"
            disabled={isLoading}
            onclick={() => copyAsComponent("react", false)}
          >
            <React size={18} />
            <span>Copy JSX</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- Svelte -->
      <Tabs.Content value="svelte">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Svelte component"
            disabled={isLoading}
            onclick={() => copyAsComponent("svelte", false)}
          >
            <Svelte size={18} />
            <span>Copy JS</span>
          </Button>

          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Svelte component"
            disabled={isLoading}
            onclick={() => copyAsComponent("svelte", true)}
          >
            <Svelte size={18} />
            <span>Copy TS</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- Vue -->
      <Tabs.Content value="vue">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Vue component"
            disabled={isLoading}
            onclick={() => copyAsComponent("vue")}
          >
            <Vue size={18} />
            <span>Copy Vue Component</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- Angular -->
      <Tabs.Content value="angular">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Standalone Component"
            disabled={isLoading}
            onclick={() => copyAsComponent("angular")}
          >
            <Angular size={18} />
            <span>Copy Standalone Component</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- Web Component -->
      <Tabs.Content value="web-component">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Web Component"
            disabled={isLoading}
            onclick={() => copyAsComponent("web-components")}
          >
            <WebComponents size={18} />
            <span>Copy Web Component</span>
          </Button>
        </section>
      </Tabs.Content>
      <!-- Astro -->
      <Tabs.Content value="astro">
        <section class="flex flex-col space-y-2">
          <Button
            variant="outline"
            class="justify-start"
            title="Copy as Astro Component"
            disabled={isLoading}
            onclick={() => copyAsComponent("astro")}
          >
            <Astro size={18} />
            <span>Copy Astro Component</span>
          </Button>
        </section>
      </Tabs.Content>
    </Tabs.Root>
    <div
      class="mt-1 flex w-full items-center text-center text-[12px] text-neutral-600 dark:text-neutral-400"
    >
      <p>
        Please ensure you have permission from the creators before using the
        SVG. Modifications are not permitted.
      </p>
    </div>
  </Popover.Content>
</Popover.Root>
