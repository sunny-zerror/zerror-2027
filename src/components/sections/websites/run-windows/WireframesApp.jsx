import { runWindows } from "@/data/runWindows";
import { Comment, Cursor, Figma, Frame } from "./parts";
import { ShopCollection, ShopHome, ShopProduct } from "./Shop";

const { summary, file, pages, page, layers, frames, cursor, comment, panel } = runWindows.wireframes;

/**
 * Mon, weeks 2–3 — every page, as wireframes in Figma: the homepage on a desktop and a phone, a
 * collection and a product, in black and white with grey boxes where the photos go — the other pages
 * listed beside them, a teammate's cursor on the canvas and nobo.'s founder's comment on the home.
 */
export default function WireframesApp() {
  return (
    <>
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="h-full">
        <Figma file={file} pages={pages} page={page} layers={layers} panel={panel}>
          <div className="relative flex flex-col items-start gap-6 p-5 md:flex-row md:gap-10 md:p-10">
            <Frame name={frames.home} selected className="w-80 md:w-150" aspect="aspect-4/3">
              <ShopHome wire />
            </Frame>
            <div className="flex items-start gap-4 md:contents">
              <Frame name={frames.phone} className="w-28 md:w-52" aspect="aspect-phone">
                <ShopHome phone wire />
              </Frame>
              <div className="flex w-44 flex-col gap-6 md:w-72 md:gap-8">
                <Frame name={frames.collection} aspect="aspect-4/3">
                  <ShopCollection wire />
                </Frame>
                <Frame name={frames.product} aspect="aspect-4/3">
                  <ShopProduct wire />
                </Frame>
              </div>
            </div>
            <Comment comment={comment} className="top-48 left-100 max-md:hidden" />
            <Cursor name={cursor} className="top-96 left-56 max-md:hidden" />
          </div>
        </Figma>
      </div>
    </>
  );
}
