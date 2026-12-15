<script lang="ts">
  import type { TableOfContentsProps } from "./toc.types";

  import { cn } from "@/utils/cn";

  let { toc, className }: TableOfContentsProps = $props();

  let activeSlug = $state<string | null>(null);

  const ACTIVE_OFFSET = 120;

  const getScrollParent = (element: HTMLElement): HTMLElement =>
    element.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ??
    document.documentElement;

  $effect(() => {
    const headings = toc
      .map((item) => document.getElementById(item.slug))
      .filter((element): element is HTMLElement => element !== null);

    if (headings.length === 0) return;

    const container = getScrollParent(headings[0]);
    const scrollTarget: HTMLElement | Window =
      container === document.documentElement ? window : container;
    let frame = 0;

    const updateActiveHeading = () => {
      frame = 0;
      const containerTop =
        container === document.documentElement
          ? 0
          : container.getBoundingClientRect().top;
      const isAtBottom =
        container.scrollTop > 0 &&
        container.scrollTop + container.clientHeight >=
          container.scrollHeight - 2;

      let current = headings[0];
      if (isAtBottom) {
        current = headings[headings.length - 1];
      } else {
        for (const heading of headings) {
          const top = heading.getBoundingClientRect().top - containerTop;
          if (top > ACTIVE_OFFSET) break;
          current = heading;
        }
      }
      activeSlug = current.id;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(updateActiveHeading);
    };

    updateActiveHeading();
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(frame);
      scrollTarget.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  });
</script>

<div
  class={cn(
    "flex flex-col text-sm text-neutral-600 dark:text-neutral-400",
    className,
  )}
>
  {#each toc as tocItem (tocItem.id)}
    {@const isActive = activeSlug === tocItem.slug}
    <a
      href={"#" + tocItem.slug}
      aria-current={isActive ? "location" : undefined}
      data-sveltekit-preload-data="off"
      class={cn(
        "pt-1 pb-1.5 transition-colors hover:text-neutral-900 dark:hover:text-neutral-50",
        tocItem.level === 2 && "ml-0 font-medium",
        tocItem.level === 3 &&
          "border-l border-neutral-200 pl-4 dark:border-neutral-800",
        tocItem.level === 4 && "ml-8",
        isActive && "text-neutral-950 dark:text-neutral-50",
        isActive &&
          tocItem.level === 3 &&
          "border-neutral-950 dark:border-neutral-50",
      )}
    >
      {tocItem.text}
    </a>
  {/each}
</div>
