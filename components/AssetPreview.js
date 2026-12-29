import EventImage from "./EventImage";
import { FormFieldsPreview } from "./FormFields";

const SCHOOL = "Connected University";
const SITE = "connected.example.edu";

// Shows an asset roughly the way its audience would see it.
export default function AssetPreview({ asset, brief, content = asset.content }) {
  const Preview = asset.kind === "ad" ? ADS[asset.channel] : asset.kind === "landing" ? Landing : Form;
  return <div className={`preview ${asset.channel ?? asset.kind}`}><Preview {...content} brief={brief} /></div>;
}

const Sender = ({ note }) => (
  <div className="sender"><span aria-hidden="true">CU</span><div><strong>{SCHOOL}</strong><small>{note}</small></div></div>
);

const ADS = {
  google: ({ headline1, headline2, headline3, description1, description2 }) => (
    <>
      <small><strong>Sponsored</strong> {SITE}</small>
      <p className="link">{[headline1, headline2, headline3].join(" | ")}</p>
      <p>{description1} {description2}</p>
    </>
  ),
  meta: ({ primaryText, headline, description, brief }) => (
    <>
      <Sender note="Sponsored" />
      <p>{primaryText}</p>
      <EventImage brief={brief} />
      <LinkCard headline={headline} text={description} />
    </>
  ),
  linkedin: ({ introText, headline, brief }) => (
    <>
      <Sender note="Promoted" />
      <p>{introText}</p>
      <EventImage brief={brief} />
      <LinkCard headline={headline} text={SITE} />
    </>
  ),
  retargeting: ({ headline, description }) => (
    <>
      <small>Banner ad</small>
      <p className="title">{headline}</p>
      <p>{description}</p>
      <span className="fake-button">Learn more</span>
    </>
  ),
  email: ({ subject, preheader, body }) => (
    <>
      <Sender note={`admissions@${SITE}`} />
      <p className="title">{subject}</p>
      <p className="preheader">{preheader}</p>
      <p className="long">{body}</p>
    </>
  ),
  organic: ({ post }) => (
    <>
      <Sender note="Post" />
      <p className="long">{post}</p>
    </>
  ),
};

const LinkCard = ({ headline, text }) => (
  <div className="link-card"><div><strong>{headline}</strong><small>{text}</small></div><span className="fake-button">Sign up</span></div>
);

const Landing = ({ headline, subheading, body, button, disclaimer, brief }) => (
  <>
    <small>{SITE}</small>
    <EventImage brief={brief} />
    <p className="title">{headline}</p>
    <p>{subheading}</p>
    <span className="fake-button">{button}</span>
    <p className="long">{body}</p>
    <p className="fine-print">{disclaimer}</p>
  </>
);

const Form = ({ heading, button, fields }) => (
  <>
    <p className="title">{heading}</p>
    <FormFieldsPreview fields={fields} />
    <span className="fake-button">{button}</span>
  </>
);
