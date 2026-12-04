import { Back } from '../components/Icons'
import { setSetting, settingsOf, useSave, type Settings } from '../lib/store'

const OPTIONS: { key: keyof Settings; title: string; text: string }[] = [
  { key: 'showTimer', title: 'Afficher le chrono', text: 'Le temps est quand même compté pour les records.' },
  { key: 'autoCross', title: 'Croix automatiques au nonogramme', text: 'Une ligne terminée se remplit de croix toute seule.' },
  { key: 'sudokuErrors', title: 'Erreurs du sudoku en rouge', text: 'Désactivé, la grille ne dit rien, comme dans un livre.' },
]

export function SettingsScreen({ back }: { back: () => void }) {
  const settings = settingsOf(useSave())
  return (
    <div className="screen">
      <div className="topbar">
        <button className="icon-btn" aria-label="Retour" onClick={back}>
          <Back />
        </button>
        <div className="topbar__title">
          <strong>Réglages</strong>
        </div>
        <span style={{ width: 44 }} />
      </div>
      <div className="settings">
        {OPTIONS.map((o) => (
          <label key={o.key} className="setting">
            <span className="setting__text">
              <strong>{o.title}</strong>
              <span className="sub">{o.text}</span>
            </span>
            <input type="checkbox" className="switch" checked={settings[o.key]} onChange={(e) => setSetting(o.key, e.target.checked)} />
          </label>
        ))}
      </div>
    </div>
  )
}
