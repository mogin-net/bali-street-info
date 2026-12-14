import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import PageMetadata from "./PageMetadata";

function meta(name: string) {
  return document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content;
}

describe("PageMetadata", () => {
  beforeEach(() => {
    document.title = "";
    document.head.querySelectorAll("meta").forEach((element) => element.remove());
  });

  it("sets the title, description and robots tags", () => {
    render(<PageMetadata title="Home" description="Road closures" robots="index,follow" />);

    expect(document.title).toBe("Home");
    expect(meta("description")).toBe("Road closures");
    expect(meta("robots")).toBe("index,follow");
  });

  it("uses the metadata with the highest priority", () => {
    render(
      <>
        <PageMetadata title="Home" description="Map" robots="index,follow" />
        <PageMetadata
          title="Report detail"
          description="One report"
          robots="noindex,follow"
          priority={1}
        />
      </>,
    );

    expect(document.title).toBe("Report detail");
    expect(meta("robots")).toBe("noindex,follow");
  });

  it("falls back to the remaining page when the active one unmounts", () => {
    const home = <PageMetadata key="home" title="Home" description="Map" robots="index,follow" />;
    const { rerender } = render(
      <>
        {home}
        <PageMetadata
          key="detail"
          title="Report detail"
          description="One report"
          robots="noindex,follow"
          priority={1}
        />
      </>,
    );

    rerender(<>{home}</>);

    expect(document.title).toBe("Home");
    expect(meta("description")).toBe("Map");
    expect(meta("robots")).toBe("index,follow");
  });

  it("updates an existing meta tag instead of adding a second one", () => {
    const { rerender } = render(
      <PageMetadata title="A" description="First" robots="index,follow" />,
    );
    rerender(<PageMetadata title="A" description="Second" robots="index,follow" />);

    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(meta("description")).toBe("Second");
  });
});
