import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen bg-cream-50 dark:bg-[#1B221A] flex flex-col items-center justify-center text-center px-6"
    >
      <div className="h-20 w-20 rounded-full bg-sage-300/30 flex items-center justify-center text-sage-700 mb-6">
        <Compass className="h-9 w-9" />
      </div>
      <p className="text-sm uppercase tracking-widest text-ink-500">404</p>
      <h1 className="font-serif text-5xl text-forest-900 dark:text-cream-50 mt-2">Lost the trail.</h1>
      <p className="mt-3 text-ink-500 dark:text-cream-50/70 max-w-md">
        That page isn't on our map yet. Wander back to your feed.
      </p>
      <Link to="/" className="mt-6">
        <Button>Take me home</Button>
      </Link>
    </motion.div>
  );
}
