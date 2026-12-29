import axios from 'axios'
import type { ConvertFormat } from './types'

export type Problem = {
  title: string
  detail: string
}

export const NO_GIF: Problem = {
  title: 'There is no GIF in that post',
  detail: 'Only GIFs from public posts can be saved, not videos or photos.',
}

/** Says what is wrong with a link that cannot be used. */
export function explainLink(link: string, wantsGif: boolean): Problem {
  if (!link.trim()) {
    return {
      title: 'Nothing to paste yet',
      detail: wantsGif
        ? 'In X, choose Share under the post, then Copy link.'
        : 'In YouTube, choose Share, then Copy link.',
    }
  }
  if (/youtu\.?be/i.test(link)) {
    if (/[?&]list=/.test(link)) {
      return {
        title: 'That link opens a playlist',
        detail: 'Open one video in it, then copy the link of that video.',
      }
    }
    if (/\/(@|channel\/|c\/|user\/)/.test(link)) {
      return {
        title: 'That link opens a channel',
        detail: 'Open one of its videos, then copy the link of that video.',
      }
    }
  }
  if (/(^|[/.])(x|twitter)\.com(\/|$)/i.test(link.trim())) {
    return {
      title: 'That link does not open a post',
      detail: 'Open the post with the GIF, choose Share under it, then Copy link.',
    }
  }
  if (wantsGif) {
    return {
      title: 'That is not a link to a post on X',
      detail: 'It should look like x.com/name/status/1234567890.',
    }
  }
  return {
    title: 'That is not a YouTube video link',
    detail: 'It should look like youtu.be/dQw4w9WgXcQ.',
  }
}

/** Says why a video or GIF did not arrive. */
export function explainFailure(error: unknown, type: ConvertFormat): Problem {
  const response = axios.isAxiosError(error) ? error.response : undefined

  if (axios.isAxiosError(error) && !response) {
    return {
      title: 'The converter could not be reached',
      detail: 'Check your internet connection, then try again.',
    }
  }

  if (response?.status === 429) {
    return {
      title: 'Hourly limit reached',
      detail: 'Wait up to an hour, then convert this video again.',
    }
  }

  const message = response?.data?.error
  if (response?.status === 400 && typeof message === 'string') {
    return {
      title: type === 'gif' ? 'This GIF was not loaded' : 'This video was not converted',
      detail: message,
    }
  }

  if (type === 'gif') {
    return {
      title: 'This GIF could not be loaded',
      detail: 'X may be busy. Try again in a minute.',
    }
  }

  return {
    title: 'This video could not be converted',
    detail:
      'Private, age-restricted and live videos do not work. If yours is a normal public video, try again in a minute.',
  }
}
