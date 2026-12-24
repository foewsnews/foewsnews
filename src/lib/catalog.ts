import type { Topic } from './domain'
export const regions: Record<string, string> = {
  global: 'World',
  na: 'North America',
  sa: 'South America',
  eu: 'Europe',
  af: 'Africa',
  asia: 'Asia',
  oc: 'Oceania'
}
export const topics: Record<string, Topic[]> = {
  global: [
    { id: 'languages', name: 'Languages' },
    { id: 'systems', name: 'Systems' },
    { id: 'hacks', name: 'Hacks' },
    { id: 'processors', name: 'Processors' },
    { id: 'security', name: 'Security' },
    { id: 'ai', name: 'AI' }
  ],
  na: [
    { id: 'languages', name: 'Languages' },
    { id: 'systems', name: 'Systems' },
    { id: 'silicon', name: 'Silicon' },
    { id: 'cybersecurity', name: 'Cybersecurity' },
    { id: 'ai', name: 'AI' },
    { id: 'cloud', name: 'Cloud' }
  ],
  sa: [
    { id: 'programming', name: 'Programming' },
    { id: 'openhardware', name: 'Open Hardware' },
    { id: 'connectivity', name: 'Connectivity' },
    { id: 'robotics', name: 'Robotics' },
    { id: 'data', name: 'Data' },
    { id: 'ai', name: 'AI' }
  ],
  eu: [
    { id: 'languages', name: 'Languages' },
    { id: 'systems', name: 'Systems' },
    { id: 'privacy', name: 'Privacy' },
    { id: 'opensource', name: 'Open Source' },
    { id: 'standards', name: 'Standards' },
    { id: 'processors', name: 'Processors' }
  ],
  af: [
    { id: 'connectivity', name: 'Connectivity' },
    { id: 'openhardware', name: 'Open Hardware' },
    { id: 'mobile', name: 'Mobile' },
    { id: 'infrastructure', name: 'Infrastructure' },
    { id: 'ai', name: 'AI' },
    { id: 'security', name: 'Security' }
  ],
  asia: [
    { id: 'processors', name: 'Processors' },
    { id: 'robotics', name: 'Robotics' },
    { id: 'ai', name: 'AI' },
    { id: 'systems', name: 'Systems' },
    { id: 'manufacturing', name: 'Manufacturing' },
    { id: 'networks', name: 'Networks' }
  ],
  oc: [
    { id: 'climatetech', name: 'Climate Tech' },
    { id: 'networks', name: 'Networks' },
    { id: 'openhardware', name: 'Open Hardware' },
    { id: 'security', name: 'Security' },
    { id: 'robotics', name: 'Robotics' },
    { id: 'ai', name: 'AI' }
  ]
}
export const labels = { ...regions, originals: 'Foews Originals', account: 'Personal posts' } as Record<
  string,
  string
>
export function regionUrl(id: string) {
  return id === 'global'
    ? '/'
    : id === 'originals'
      ? '/originals'
      : id === 'account'
        ? '/account'
        : '/region/' + id
}
