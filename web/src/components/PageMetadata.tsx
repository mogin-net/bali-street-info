import { useEffect, useId } from "react";

interface PageMetadataProps {
  title: string;
  description: string;
  robots: "index,follow" | "noindex,follow";
}

const activeMetadata = new Map<string, PageMetadataProps & { priority: number }>();
let currentMetadataKey: string | null = null;

function applyActiveMetadata() {
  const active = [...activeMetadata.entries()].sort((a, b) => b[1].priority - a[1].priority)[0];
  if (!active) return;
  currentMetadataKey = active[0];
  document.title = active[1].title;
  for (const [name, content] of [["description", active[1].description], ["robots", active[1].robots]]) {
    let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.name = name;
      document.head.append(element);
    }
    element.content = content;
  }
}

export default function PageMetadata({ title, description, robots, priority = 0 }: PageMetadataProps & { priority?: number }) {
  const id = useId();
  useEffect(() => {
    activeMetadata.set(id, { title, description, robots, priority });
    applyActiveMetadata();
    return () => {
      activeMetadata.delete(id);
      if (currentMetadataKey === id) applyActiveMetadata();
    };
  }, [id, title, description, robots, priority]);

  return null;
}
