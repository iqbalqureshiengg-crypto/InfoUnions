import { ActionForm, CheckboxField, FileField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import type { FormState } from "@/lib/types";

export type ArticleFormValues = {
  title?: string; slug?: string; excerpt?: string | null; content?: string; category_id?: string | null; author_name?: string;
  status?: string; is_featured?: boolean; is_trending?: boolean; publishedAtInput?: string; seo_title?: string | null;
  seo_description?: string | null; featured_image_url?: string | null; featured_image_alt?: string | null;
};

export function ArticleForm({
  action,
  values = {},
  categories,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  values?: ArticleFormValues;
  categories: Array<{ id: string; name: string }>;
}) {
  return (
    <ActionForm action={action} spamProtection={false} resetOnSuccess={false} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-5 rounded-xl border border-line bg-white p-6 xl:col-span-2">
        <TextField name="title" label="Title" required defaultValue={values.title} />
        <TextField name="slug" label="URL slug" defaultValue={values.slug} hint="Leave empty to create it from the title, e.g. /news/my-article-title" />
        <TextAreaField name="excerpt" label="Short description" rows={2} defaultValue={values.excerpt ?? ""} hint="Shown on article cards and in search results." />
        <TextAreaField
          name="content"
          label="Article content"
          required
          rows={22}
          defaultValue={values.content}
          hint="Formatting: ## Heading, ### Subheading, **bold**, *italic*, - bullet list, [link text](https://…). Leave a blank line between paragraphs."
        />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl border border-line bg-white p-6">
          <SelectField name="status" label="Status" required defaultValue={values.status ?? "draft"} placeholder="Select" options={[{ value: "draft", label: "Draft (hidden)" }, { value: "published", label: "Published" }]} />
          <TextField name="publishedAt" type="datetime-local" label="Publish date (India time)" defaultValue={values.publishedAtInput} hint="Leave empty to use the moment you publish. A future date schedules the article." />
          <SelectField name="categoryId" label="Category" defaultValue={values.category_id ?? ""} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          <TextField name="authorName" label="Author" defaultValue={values.author_name ?? "InfoUnions Editorial"} />
          <CheckboxField name="isFeatured" label="Featured article (shown at the top of News & Insights)" defaultChecked={values.is_featured} />
          <CheckboxField name="isTrending" label="Show in “Trending”" defaultChecked={values.is_trending} />
        </div>
        <div className="space-y-4 rounded-xl border border-line bg-white p-6">
          {values.featured_image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={values.featured_image_url} alt="" className="aspect-video w-full rounded-md object-cover" />
          )}
          <FileField name="image" label={values.featured_image_url ? "Replace featured image" : "Featured image"} accept="image/png,image/jpeg,image/webp,image/avif" hint="Landscape, at least 1600×900 px, up to 5 MB." />
          <TextField name="imageAlt" label="Image description (for accessibility)" defaultValue={values.featured_image_alt ?? ""} />
          {values.featured_image_url && <CheckboxField name="removeImage" label="Remove current image" />}
        </div>
        <div className="space-y-4 rounded-xl border border-line bg-white p-6">
          <TextField name="seoTitle" label="SEO title" defaultValue={values.seo_title ?? ""} maxLength={70} />
          <TextAreaField name="seoDescription" label="SEO description" rows={3} defaultValue={values.seo_description ?? ""} maxLength={170} />
        </div>
        <SubmitButton pendingLabel="Saving…" className="w-full">Save article</SubmitButton>
      </div>
    </ActionForm>
  );
}
