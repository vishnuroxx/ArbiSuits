export default function InformationCard({ label, value }: any) {
  return (
    <div className="card">
      <p className="card-label" key={label}>
        {label}
      </p>
      <p className="card-value">{value}</p>
    </div>
  );
}
