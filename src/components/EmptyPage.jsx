export default function EmptyPage({ title, description, icon: Icon }) {
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-base-content sm:text-3xl">
          {title}
        </h1>
      </header>

      <div className="surface-card">
        <div className="flex flex-col items-center px-6 py-14 text-center sm:py-20">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm leading-relaxed text-base-content/70 sm:text-base">
            {description}
          </p>
        </div>
      </div>
    </section>
  )
}
