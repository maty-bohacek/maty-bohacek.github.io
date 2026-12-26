import { getBlogPosts, getBlogPostBySlug } from '@/lib/blog';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Metadata } from 'next';
import BlogContent from '@/components/BlogContent';
import { ChevronLeftIcon } from '@/components/Icons';

interface BlogPostPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  const posts = getBlogPosts();
  if (posts.length === 0) {
    // Next.js output: export requires at least one param for dynamic routes.
    // Return a placeholder that will render as a 404 page.
    return [{ slug: '_not-found' }];
  }
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: 'Post Not Found',
    };
  }

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.date,
      images: post.coverImage ? [post.coverImage] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: post.coverImage ? [post.coverImage] : [],
    },
  };
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return (
    <article className="min-h-screen">
      {/* Header */}
      <header className="site-container pt-12 pb-5">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 mb-6 text-sm font-ui text-neutral-500">
          <Link href="/blog" className="inline-flex items-center gap-1 hover:text-neutral-900 transition-colors">
            <ChevronLeftIcon />
            Back to Blog
          </Link>
          <span>{post.category}</span>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </div>

        <h1 className="text-2xl font-bold text-neutral-900 leading-snug">
          {post.title}
        </h1>

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs font-ui px-2 py-0.5 bg-neutral-100 text-neutral-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Cover Image */}
      {post.coverImage && (
        <div className="site-container mb-8">
          <figure>
            <div className="aspect-[2/1] bg-neutral-200 overflow-hidden">
              <Image
                src={post.coverImage}
                alt={post.coverCaption ? '' : post.title}
                width={1200}
                height={600}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            {post.coverCaption && (
              <figcaption className="text-center text-sm text-neutral-500 mt-3">
                {post.coverCaption}
              </figcaption>
            )}
          </figure>
        </div>
      )}

      {/* Content */}
      <div className="site-container py-8">
        <BlogContent content={post.content} />
        <p className="mt-12 text-sm font-ui text-neutral-500">
          First Published: <time className="whitespace-nowrap" dateTime={post.date}>{formatDate(post.date)}</time>
          {post.edited.map((date, i) => (
            <span key={date}>
              {i === 0 ? '; Edited: ' : '; '}
              <time className="whitespace-nowrap" dateTime={date}>{formatDate(date)}</time>
            </span>
          ))}
        </p>
      </div>
    </article>
  );
}
