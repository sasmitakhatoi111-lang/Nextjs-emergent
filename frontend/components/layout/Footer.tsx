import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t bg-white mt-auto" data-testid="main-footer">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">W</span>
              </div>
              <span className="text-xl font-bold text-gradient">WeboAsk</span>
            </div>
            <p className="text-sm text-gray-600">
              A community-driven Q&A platform where knowledge grows through collaboration.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Explore</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link href="/topics" className="hover:text-purple-600 transition-colors">Topics</Link></li>
              <li><Link href="/leaderboard" className="hover:text-purple-600 transition-colors">Leaderboard</Link></li>
              <li><Link href="/achievements" className="hover:text-purple-600 transition-colors">Achievements</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link href="/about" className="hover:text-purple-600 transition-colors">About</Link></li>
              <li><Link href="/contact" className="hover:text-purple-600 transition-colors">Contact</Link></li>
              <li><Link href="/community-guidelines" className="hover:text-purple-600 transition-colors">Guidelines</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li><Link href="/privacy" className="hover:text-purple-600 transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-purple-600 transition-colors">Terms of Service</Link></li>
              <li><Link href="/cookie-policy" className="hover:text-purple-600 transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} WeboAsk. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
