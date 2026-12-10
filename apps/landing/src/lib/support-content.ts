import type { ResponseContentPageDto } from "@softsurgery/x-materials";

export const fallbackSupportPages: Record<string, ResponseContentPageDto> = {
  en: {
    id: "f78a2301-49e0-47b8-8c12-32b0d649ae92",
    slug: "support",
    title: "Support & Help Center",
    subtitle:
      "Need help with Instanct? Our support team is here to assist you.",
    locale: "en",
    createdAt: new Date("2026-10-11T00:00:00.000Z"),
    updatedAt: new Date("2026-10-11T00:00:00.000Z"),
    deletedAt: null,
    isDeletionRestricted: false,
    body: `<p>Welcome to the Instanct Support Center. Whether you have questions about how the app works, need help managing your account, or want to report a technical issue, our dedicated team is here to help.</p>

<h2>1. Contact Our Team</h2>
<p>You can contact our support team directly via email or from within the app:</p>
<ul>
  <li><strong>General Support &amp; Technical Help:</strong> <a href="mailto:{{company.support}}"><mark>{{company.support}}</mark></a></li>
  <li><strong>Privacy &amp; Data Inquiries:</strong> <a href="mailto:{{company.privacyEmail}}"><mark>{{company.privacyEmail}}</mark></a></li>
  <li><strong>In-App Support:</strong> Open the app and navigate to <em>Settings &gt; Help &amp; Feedback</em> or tap <em>Report a Bug</em>.</li>
</ul>
<p>Our team typically responds to inquiries within 24 to 48 business hours (Monday through Friday).</p>

<h2>2. Frequently Asked Questions</h2>
<details>
  <summary>How do I create or edit my profile?</summary>
  <p>Go to your profile tab in the app and tap "Edit Profile". You can update your photo, bio, company, job title, skills, and networking intent at any time.</p>
</details>

<details>
  <summary>How do proximity discovery and live sessions work?</summary>
  <p>When location permissions are granted, you can discover other professionals in your area on the interactive map. Starting a session indicates that you are open to connect, meet, or chat with peers in the same venue or event.</p>
</details>

<details>
  <summary>How do I manage my location and privacy settings?</summary>
  <p>You have complete control over your privacy. You can turn location sharing on or off at any time in <em>Settings &gt; Privacy</em>, or choose to appear only within a general venue area without sharing exact GPS coordinates.</p>
</details>

<details>
  <summary>How do I manage my subscriptions or in-app purchases?</summary>
  <p>Subscriptions and premium features are billed through the Apple App Store or Google Play. To view, change, or cancel your subscription, visit your device settings (on iOS: <em>Settings &gt; Apple ID &gt; Subscriptions</em>; on Android: <em>Google Play Store &gt; Subscriptions</em>).</p>
</details>

<details>
  <summary>How do I report inappropriate behavior or content?</summary>
  <p>Community safety and trust are our top priorities. You can report or block any user directly from their profile or conversation view by tapping the options menu (•••) and selecting "Report" or "Block". Our moderation team reviews every report thoroughly.</p>
</details>

<details>
  <summary>How do I delete my account and data?</summary>
  <p>To permanently delete your account and all associated data, open the app, go to <em>Settings &gt; Session</em>, and tap "Remove Account". Account deletion is immediate and irreversible.</p>
</details>

<h2>3. Submitting a Bug Report</h2>
<p>If you experience any technical issues with the application, please provide the following details when contacting us:</p>
<ul>
  <li>Your device model and operating system version (e.g., iPhone 15 Pro, iOS 18);</li>
  <li>Instanct app version (found in <em>Settings &gt; About</em>);</li>
  <li>A detailed description of the issue and steps to reproduce it;</li>
  <li>Screenshots or screen recordings if applicable.</li>
</ul>

<h2>4. Publisher &amp; Useful Links</h2>
<p>Instanct is published by <mark>{{company.legalName}}</mark>, located at <mark>{{company.address}}</mark>.</p>
<ul>
  <li>Review our <a href="/terms">Terms of Service</a></li>
  <li>Review our <a href="/privacy">Privacy Policy</a></li>
</ul>`,
  },
  fr: {
    id: "d1487f5e-38aa-46d2-9721-e0e64391b157",
    slug: "support",
    title: "Support & Centre d'aide",
    subtitle:
      "Besoin d'aide avec Instanct ? Notre équipe est à votre écoute pour vous accompagner dans votre expérience.",
    locale: "fr",
    createdAt: new Date("2026-10-11T00:00:00.000Z"),
    updatedAt: new Date("2026-10-11T00:00:00.000Z"),
    deletedAt: null,
    isDeletionRestricted: false,
    body: `<p>Bienvenue sur le centre d'assistance Instanct. Que vous ayez une question sur le fonctionnement de l'application, besoin d'aide pour gérer votre compte ou un problème technique à signaler, notre équipe est là pour vous aider.</p>

<h2>1. Contacter notre équipe</h2>
<p>Vous pouvez contacter directement notre équipe d'assistance par e-mail ou depuis l'application :</p>
<ul>
  <li><strong>Support général et assistance technique :</strong> <a href="mailto:{{company.support}}"><mark>{{company.support}}</mark></a></li>
  <li><strong>Confidentialité et données personnelles :</strong> <a href="mailto:{{company.privacyEmail}}"><mark>{{company.privacyEmail}}</mark></a></li>
  <li><strong>Support dans l'application :</strong> Rendez-vous dans <em>Paramètres &gt; Aide &amp; Commentaires</em> ou appuyez sur <em>Signaler un bug</em>.</li>
</ul>
<p>Notre équipe s'engage à traiter votre demande sous 24 à 48 heures ouvrées (du lundi au vendredi).</p>

<h2>2. Questions fréquentes</h2>
<details>
  <summary>Comment créer ou modifier mon profil ?</summary>
  <p>Accédez à l'onglet Profil dans l'application et appuyez sur « Modifier le profil ». Vous pouvez mettre à jour votre photo, votre biographie, votre entreprise, votre fonction, vos compétences et vos objectifs de networking à tout moment.</p>
</details>

<details>
  <summary>Comment fonctionnent la découverte à proximité et les sessions ?</summary>
  <p>Lorsque la géolocalisation est activée, vous pouvez découvrir les professionnels présents autour de vous sur la carte interactive. Lancer une session indique que vous êtes disponible pour échanger ou vous rencontrer lors d'un événement ou dans un même lieu.</p>
</details>

<details>
  <summary>Comment gérer mes paramètres de localisation et de confidentialité ?</summary>
  <p>Votre vie privée est essentielle. Vous pouvez activer ou désactiver votre géolocalisation à tout moment dans <em>Paramètres &gt; Confidentialité</em>, ou choisir d'apparaître uniquement dans une zone générale sans partager vos coordonnées exactes.</p>
</details>

<details>
  <summary>Comment gérer mon abonnement ou mes achats intégrés ?</summary>
  <p>Les abonnements et fonctionnalités optionnelles sont gérés par l'App Store d'Apple ou Google Play. Pour afficher, modifier ou résilier votre abonnement, rendez-vous dans les réglages de votre appareil (sur iOS : <em>Réglages &gt; Identifiant Apple &gt; Abonnements</em> ; sur Android : <em>Google Play Store &gt; Abonnements</em>).</p>
</details>

<details>
  <summary>Comment signaler un utilisateur ou un comportement abusif ?</summary>
  <p>La sécurité de notre communauté est notre priorité absolue. Vous pouvez signaler ou bloquer tout utilisateur directement depuis son profil ou une conversation en sélectionnant le menu d'options (•••) puis « Signaler » ou « Bloquer ». Notre équipe de modération étudie chaque signalement avec attention.</p>
</details>

<details>
  <summary>Comment supprimer mon compte et mes données ?</summary>
  <p>Pour supprimer définitivement votre compte, ouvrez l'application, rendez-vous dans <em>Paramètres &gt; Session</em>, puis sélectionnez « Supprimer mon compte ». La suppression est définitive et entraîne l'effacement irréversible de vos données.</p>
</details>

<h2>3. Signaler un bug technique</h2>
<p>Si vous rencontrez un dysfonctionnement technique dans l'application, merci de nous transmettre les informations suivantes lors de votre prise de contact :</p>
<ul>
  <li>Le modèle de votre appareil et la version du système d'exploitation (ex. iPhone 15 Pro, iOS 18) ;</li>
  <li>La version de l'application Instanct (affichée dans <em>Paramètres &gt; À propos</em>) ;</li>
  <li>Une description détaillée de l'incident et les étapes pour le reproduire ;</li>
  <li>Des captures d'écran ou vidéos si cela est pertinent.</li>
</ul>

<h2>4. Informations éditeur &amp; Liens utiles</h2>
<p>Instanct est édité par <mark>{{company.legalName}}</mark>, situé à <mark>{{company.address}}</mark>.</p>
<ul>
  <li>Consulter nos <a href="/terms">Conditions générales d'utilisation</a></li>
  <li>Consulter notre <a href="/privacy">Politique de confidentialité</a></li>
</ul>`,
  },
};
