import { site, whatsappLink } from '@/lib/site.config';
import { IconCheck, IconWhatsapp } from '@/components/viewer/icons';

export function Pricing() {
  const { currency, gstNote, plans, amc } = site.pricing;

  return (
    <section id="pricing" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-600">Pricing</p>
          <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-ink-900 sm:text-4xl">
            One project, one price
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-600">
            Pay once to build it. Keep it live for a small yearly fee — the first year is on us.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-3xl border p-7 ${
                plan.popular
                  ? 'border-gold-500 bg-ink-950 text-white shadow-2xl lg:-my-3 lg:py-10'
                  : 'border-ink-200 bg-white'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-500 px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-950">
                  Most popular
                </span>
              )}

              <h3
                className={`text-sm font-bold uppercase tracking-wider ${
                  plan.popular ? 'text-gold-400' : 'text-ink-500'
                }`}
              >
                {plan.name}
              </h3>

              <div className="mt-4 flex items-baseline gap-1">
                {plan.price === 'Custom' ? (
                  <span
                    className={`text-4xl font-bold ${plan.popular ? 'text-white' : 'text-ink-900'}`}
                  >
                    Custom
                  </span>
                ) : (
                  <>
                    <span
                      className={`text-2xl font-bold ${
                        plan.popular ? 'text-ink-400' : 'text-ink-400'
                      }`}
                    >
                      {currency}
                    </span>
                    <span
                      className={`text-4xl font-bold tracking-tight ${
                        plan.popular ? 'text-white' : 'text-ink-900'
                      }`}
                    >
                      {plan.price}
                    </span>
                  </>
                )}
              </div>
              <p className={`mt-1 text-xs ${plan.popular ? 'text-ink-400' : 'text-ink-500'}`}>
                {plan.unit}
                {plan.price !== 'Custom' && ` · ${gstNote}`}
              </p>

              <p
                className={`mt-4 text-sm leading-relaxed ${
                  plan.popular ? 'text-ink-300' : 'text-ink-600'
                }`}
              >
                {plan.blurb}
              </p>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className={`flex gap-2.5 text-sm leading-snug ${
                      plan.popular ? 'text-ink-200' : 'text-ink-700'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0 text-emerald-500">
                      <IconCheck className="h-4 w-4" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>

              <a
                href={whatsappLink(
                  `Hi Haathi Home! I'm interested in the ${plan.name} plan for my plotting project.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-7 flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                  plan.popular
                    ? 'bg-gold-500 text-ink-950 hover:bg-gold-400'
                    : 'bg-ink-900 text-white hover:bg-ink-800'
                }`}
              >
                <IconWhatsapp className="h-4 w-4" />
                {plan.price === 'Custom' ? 'Talk to us' : `Get ${plan.name}`}
              </a>
            </div>
          ))}
        </div>

        {/* recurring line */}
        <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-4 rounded-2xl border border-ink-200 bg-ink-50 p-6 text-center sm:flex-row sm:text-left">
          <div className="flex-1">
            <h3 className="text-sm font-bold text-ink-900">Hosting &amp; support</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-600">{amc.note}</p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="text-2xl font-bold text-ink-900">
              {currency}
              {amc.price}
            </p>
            <p className="text-[11px] text-ink-500">{amc.unit}</p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-ink-500">
          Prices exclude GST. Bulk pricing available for 3+ projects.
        </p>
      </div>
    </section>
  );
}
