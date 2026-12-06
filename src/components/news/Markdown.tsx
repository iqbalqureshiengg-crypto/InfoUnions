import ReactMarkdown from "react-markdown";

/**
 * Renders article/event text written in Markdown. Raw HTML is NOT rendered,
 * which protects visitors from script injection even if content is pasted in.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-iu">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href, children: c }) => {
            const external = href?.startsWith("http");
            return (
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
                {c}
              </a>
            );
          },
          h1: ({ children: c }) => <h2>{c}</h2>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
