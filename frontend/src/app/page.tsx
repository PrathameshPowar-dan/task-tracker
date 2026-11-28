import { redirect } from 'next/navigation';

// The (app) layout sends logged-out visitors on to /login.
export default function Home() {
  redirect('/tasks');
}
