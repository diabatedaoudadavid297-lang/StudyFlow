export default function EmptyPage({ title, description, icon: Icon }) {
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-base-content sm:text-3xl">
          {title}
        </h1>
      </header>

      <div className="card border border-base-300 bg-base-100 shadow-xs">
        <div className="card-body items-center px-6 py-12 text-center sm:py-16">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-base-200 text-primary">
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm leading-relaxed text-base-content/75 sm:text-base">
            {description}
          </p>
        </div>
      </div>
    </section>
  )
}
