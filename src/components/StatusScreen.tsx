import type { ReactNode } from 'react'

/** Full-screen loading/error message. Errors pass an action (retry) as children. */
export function StatusScreen({
  title,
  body,
  children,
}: {
  title: string
  body?: string
  children?: ReactNode
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-6 text-text">
      <div className="w-full max-w-md text-center">
        <h1 className="text-h2 font-semibold">{title}</h1>
        {body ? (
          <p className="mt-2 text-body-lg leading-relaxed text-muted">{body}</p>
        ) : null}
        {children ? (
          <div className="mt-4 flex justify-center">{children}</div>
        ) : null}
      </div>
    </main>
  )
}
