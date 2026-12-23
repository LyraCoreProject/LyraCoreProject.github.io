import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts, postHref } from "../../lib/content";

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: "LyraCore blog",
    description: "Posts about LyraCore and its releases.",
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      link: postHref(post),
      pubDate: post.data.date,
      description: post.data.summary,
    })),
  });
}
