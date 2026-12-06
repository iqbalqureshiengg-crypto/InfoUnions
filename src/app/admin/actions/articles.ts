"use server";

import { redirect } from "next/navigation";
import { adminAction, bool, dbError, isUuid, istToIso, optStr, revalidatePublic, str, uploadImage } from "@/lib/admin/helpers";
import { readingMinutes, slugify } from "@/lib/utils";
import type { FormState } from "@/lib/types";

export async function saveArticle(articleId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("articles", async ({ admin, db }) => {
    const title = str(fd, "title");
    const content = str(fd, "content");
    const errors: Record<string, string> = {};
    if (title.length < 5) errors.title = "Title must be at least 5 characters.";
    if (!content) errors.content = "Article content is required.";
    const slug = slugify(str(fd, "slug") || title);
    if (!slug) errors.slug = "Enter a URL slug.";
    const status = str(fd, "status") === "published" ? "published" : "draft";
    const categoryId = str(fd, "categoryId");
    if (categoryId && !isUuid(categoryId)) errors.categoryId = "Choose a category.";
    if (Object.keys(errors).length) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: errors };

    let imageUrl: string | null | undefined;
    try {
      imageUrl = await uploadImage(db, fd.get("image"), "articles");
    } catch (e) {
      return { status: "error", fieldErrors: { image: (e as Error).message } };
    }
    if (bool(fd, "removeImage")) imageUrl = null;

    const publishedAt = istToIso(str(fd, "publishedAt")) ?? (status === "published" ? new Date().toISOString() : null);
    const row = {
      title,
      slug,
      excerpt: optStr(fd, "excerpt"),
      content,
      category_id: categoryId || null,
      author_name: str(fd, "authorName") || "InfoUnions Editorial",
      status,
      is_featured: bool(fd, "isFeatured"),
      is_trending: bool(fd, "isTrending"),
      published_at: publishedAt,
      reading_minutes: readingMinutes(content),
      seo_title: optStr(fd, "seoTitle"),
      seo_description: optStr(fd, "seoDescription"),
      featured_image_alt: optStr(fd, "imageAlt"),
      ...(imageUrl !== undefined ? { featured_image_url: imageUrl } : {}),
    };

    if (row.is_featured) {
      // Only one featured article at a time.
      await db.from("articles").update({ is_featured: false }).eq("is_featured", true).neq("id", articleId ?? "00000000-0000-0000-0000-000000000000");
    }
    const res = articleId
      ? await db.from("articles").update(row).eq("id", articleId).select("id").single()
      : await db.from("articles").insert({ ...row, created_by: admin.id }).select("id").single();
    if (res.error) return dbError(res.error.message);
    revalidatePublic();
    if (!articleId) redirect(`/admin/articles/${res.data.id}?saved=1`);
    return { status: "success", message: status === "published" ? "Article saved and published." : "Draft saved." };
  });
}

export async function toggleArticleStatus(articleId: string, publish: boolean) {
  await adminAction("articles", async ({ db }) => {
    const update = publish ? { status: "published", published_at: new Date().toISOString() } : { status: "draft" };
    const { data: current } = await db.from("articles").select("published_at").eq("id", articleId).single();
    if (publish && current?.published_at) delete (update as { published_at?: string }).published_at;
    await db.from("articles").update(update).eq("id", articleId);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/articles");
}

export async function deleteArticle(articleId: string) {
  await adminAction("articles", async ({ db }) => {
    await db.from("articles").delete().eq("id", articleId);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/articles?deleted=1");
}

export async function saveArticleCategory(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("articles", async ({ db }) => {
    const name = str(fd, "name");
    if (name.length < 2) return { status: "error", fieldErrors: { name: "Enter a category name." } };
    const { error } = await db.from("article_categories").insert({ name, slug: slugify(name), sort_order: 100 });
    if (error) return dbError(error.message.includes("duplicate") ? "A category with this name already exists." : error.message);
    revalidatePublic();
    return { status: "success", message: `Category “${name}” added.` };
  });
}

export async function deleteArticleCategory(id: string) {
  await adminAction("articles", async ({ db }) => {
    await db.from("article_categories").delete().eq("id", id);
    revalidatePublic();
    return { status: "success" };
  });
  redirect("/admin/articles/categories");
}
