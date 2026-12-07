import React from "react";
import "../styles/pages.css";

function Contact() {
  return (
    <div className="contact-page">

      <h2>Contact Us</h2>

      <div className="contact-grid">

        <div className="contact-info-card">
          <div className="contact-icon">📞</div>
          <h4>Phone</h4>
          <p><a href="tel:+917871477770">+91 78714 77770</a></p>
        </div>

        <div className="contact-info-card">
          <div className="contact-icon">✉</div>
          <h4>Email</h4>
          <p><a href="mailto:yrddd7777@gmail.com">yrddd7777@gmail.com</a></p>
        </div>

        <div className="contact-info-card">
          <div className="contact-icon">🕐</div>
          <h4>Availability</h4>
          <p>24 / 7 Support</p>
        </div>

      </div>

    </div>
  );
}

export default Contact;
