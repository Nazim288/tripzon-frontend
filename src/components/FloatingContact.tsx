import { Link } from "react-router-dom";

export function FloatingContact() {
  return (
    <div className="floating-contact">
      <Link to="/contacts" className="btn btn-primary floating-contact__btn">
        Связаться
      </Link>
    </div>
  );
}
