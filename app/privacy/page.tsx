import { PageHead } from '../components/PageParts'
import { pageMetadata } from '@/helper/site'

export const metadata = pageMetadata({
  title: 'Privacy Policy | YtToMP3',
  description:
    'What YtToMP3 does with the links you paste, and which other companies handle data when you use the converter.',
  path: '/privacy',
})

export default function PrivacyPage() {
  return (
    <PageHead title="Privacy policy">
      <p>
        You do not need an account. We use the link you paste to get the video or GIF you asked
        for.
      </p>
      <p>
        When you paste a link, your browser asks YouTube for the title and picture of the video so
        the page can show them. YouTube can see that request.
      </p>
      <p>
        When the link opens a post on X, our server asks X for the GIF in it. Your browser also loads
        a still picture of the GIF from X, and X can see that request.
      </p>
      <p>
        Google reCAPTCHA v3 protects the converter from abuse. Google may collect device and
        interaction data under its own{' '}
        <a className="link" href="https://policies.google.com/privacy">
          privacy policy
        </a>
        .
      </p>
      <p>
        We use Vercel Analytics to count visits without identifying you. We do not sell personal
        data. The page colours you choose are remembered in your own browser and are not sent to us.
      </p>
      <p>
        Converted files come from our conversion server or the services it uses. Do not put
        personal information in the link box.
      </p>
    </PageHead>
  )
}
