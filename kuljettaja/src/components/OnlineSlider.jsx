import Slider from './Slider'

// Liu'uta oikealle = ajossa, takaisin vasemmalle = ei ajossa.
export default function OnlineSlider({ online, onChange }) {
  return <Slider title="Liu’uta aloittaaksesi" backTitle="Liu’uta lopettaaksesi" label="Ajossa" on={online} onChange={onChange} />
}
