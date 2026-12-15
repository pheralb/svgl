import { page } from "$app/state";
import { goto } from "$app/navigation";
import { SvelteURLSearchParams } from "svelte/reactivity";

interface SearchParams {
  params: Record<string, string | null>;
}

const getParamValue = (key: string): string | null => {
  return page.url.searchParams.get(key);
};

const addParams = ({ params }: SearchParams) => {
  const searchParams = new SvelteURLSearchParams(page.url.search);
  Object.entries(params).forEach(([key, value]) => {
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
  });
  goto(`?${searchParams.toString()}`, {
    reset: false,
    replace: true,
  });
};

const deleteParam = (key: string) => {
  const params = new SvelteURLSearchParams(page.url.search);
  params.delete(key);
  goto(`?${params.toString()}`, {
    reset: false,
    replace: true,
  });
};

export { getParamValue, addParams, deleteParam };
