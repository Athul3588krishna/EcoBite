const DIET_META = {
  veg: { className: 'badge-success', label: '🟢 Veg' },
  vegan: { className: 'badge-info', label: '🌱 Vegan' },
  'non-veg': { className: 'badge-warning', label: '🔴 Non-Veg' }
};

const FoodTags = ({ item }) => {
  const diet = DIET_META[item.dietaryType] || DIET_META['non-veg'];

  return (
    <>
      {item.isSurpriseBag && (
        <span
          className="badge"
          style={{ fontSize: '0.65rem', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: '#fff', fontWeight: 700 }}
        >
          🎁 MYSTERY BAG
        </span>
      )}
      <span className={`badge ${diet.className}`} style={{ fontSize: '0.65rem' }}>
        {diet.label}
      </span>
      {item.allergens?.map((tag) => (
        <span key={tag} className="badge badge-secondary" style={{ fontSize: '0.6rem', background: 'rgba(255,255,255,0.06)' }}>
          {tag}
        </span>
      ))}
    </>
  );
};

export default FoodTags;
