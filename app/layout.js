import './globals.css';
import StoreProvider from './store/storeProvider';
import Navbar from './Components/Navbar';

export const metadata = {
  title: 'FinBoard - Finance Dashboard Builder',
  description: 'Build custom finance dashboards with real-time data',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <StoreProvider>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1 p-4 md:p-6">
              {children}
            </main>
            <footer className="border-t border-gray-200 dark:border-gray-800 p-4 text-center text-sm text-gray-500 dark:text-gray-400">
              <p>FinBoard © 2024 - Finance Dashboard Builder for Real-time Data</p>
            </footer>
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}