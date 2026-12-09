export default function RewardsPage() {
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">

        <div className="text-center mb-10">
          <p className="text-pink-500 tracking-widest text-sm">
            MR DETAILING
          </p>

          <h1 className="text-4xl font-bold mt-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
            REWARDS
          </h1>

          <p className="text-gray-400 mt-4">
            Where Clean Meets Luxury
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8">

          <h2 className="text-2xl font-bold mb-2">
            Become a Member
          </h2>

          <p className="text-gray-400 mb-6">
            Join for free. Earn points with every detail
            and unlock exclusive rewards.
          </p>

          <div className="space-y-5">

            <div>
              <label htmlFor="fullName" className="text-sm text-gray-300">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                placeholder="Enter your name"
                autoComplete="name"
                className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
              />
            </div>

            <div>
              <label htmlFor="phone" className="text-sm text-gray-300">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="(613) 000-0000"
                autoComplete="tel"
                className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
              />
            </div>

            <button
              type="button"
              disabled
              className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-orange-400 opacity-70"
            >
              Join MR Detailing Rewards
            </button>

            <p className="text-center text-xs text-gray-400">
              Registration coming soon
            </p>

          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6 text-center">

          <div className="border border-zinc-800 rounded-2xl p-5">
            <p className="text-2xl font-bold text-pink-500">
              $1 = 1 PT
            </p>
            <p className="text-sm text-gray-400 mt-2">
              Earn with every detail
            </p>
          </div>

          <div className="border border-zinc-800 rounded-2xl p-5">
            <p className="text-2xl font-bold text-pink-500">
              $25 OFF
            </p>
            <p className="text-sm text-gray-400 mt-2">
              Every 500 points
            </p>
          </div>

        </div>

        <p className="text-center text-gray-500 text-xs mt-8">
          Free membership. No payment required.
        </p>

      </div>
    </main>
  );
}
