import { LINKS } from "@/lib/constants"
import type { Locale } from "@/lib/i18n"
import type { PersonalProfile } from "@/lib/model/profile"
import { getCurrentCompany } from "@/lib/profile-format"
import { translations } from "@/lib/translations"

export interface PhoneReply {
  question: string
  answer: string
  showsApps?: boolean
  links?: Array<{ label: string; href: string }>
}

/** The questions visitors can tap in the phone's chat, with their answers. */
export function getPhoneReplies(
  locale: Locale,
  profile: PersonalProfile,
  role: string,
  hasApps: boolean,
): PhoneReply[] {
  const t = translations[locale]
  const company = getCurrentCompany(profile.experience)
  const job = company ? `${role} ${t["chat.at"]} ${company}` : role

  return [
    { question: t["chat.workQuestion"], answer: `${t["chat.workRole"]} ${job}. ${t["chat.workTools"]}` },
    ...(hasApps ? [{ question: t["chat.projectsQuestion"], answer: t["chat.projectsAnswer"], showsApps: true }] : []),
    {
      question: t["chat.resumeQuestion"],
      answer: t["chat.resumeAnswer"],
      links: [{ label: t["hero.resume"], href: LINKS.resume }],
    },
    {
      question: t["chat.contactQuestion"],
      answer: t["chat.contactAnswer"],
      links: [
        { label: t["chat.email"], href: LINKS.email },
        { label: t["chat.linkedin"], href: LINKS.linkedin },
      ],
    },
  ]
}
