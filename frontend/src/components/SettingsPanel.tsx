export default function SettingsPanel({ settings, setSettings }: any) {
  return (
    <>
      <h1>SETTINGS</h1>
      <ul>
        {settings.map(([key, val]: any) => (
          <li>
            {key} : {val}
          </li>
        ))}
      </ul>
    </>
  );
}
