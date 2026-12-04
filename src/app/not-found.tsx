import { buttonVariants } from '@/components/ui/button'
import { Logo } from '@/components/layout/logo'
import Link from 'next/link'
import { ArrowRight, Home, Search } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="container-page flex h-20 items-center">
        <Logo showTagline />
      </div>
      <main className="container-page flex flex-1 items-center justify-center py-16">
        <div className="max-w-xl text-center">
          <p className="font-display text-8xl font-extrabold tracking-tighter text-primary/20">404</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            This page has moved out.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted-foreground">
            The page you are looking for doesn’t exist or may have been taken down. Let’s get you
            back to finding a home.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className={buttonVariants()}>
              <Home className="size-4" aria-hidden="true" />
              Back to home
            </Link>
            <Link href="/properties" className={buttonVariants({ variant: 'outline' })}>
              <Search className="size-4" aria-hidden="true" />
              Browse properties
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
