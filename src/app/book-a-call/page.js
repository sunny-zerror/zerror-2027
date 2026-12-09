import { BookACallScreen } from "@/components/sections/book-a-call";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/book-a-call");

export default function BookACallPage() {
  return (
    <>
      <JsonLd data={pageSchema("/book-a-call")} />
      <BookACallScreen />
    </>
  );
}
