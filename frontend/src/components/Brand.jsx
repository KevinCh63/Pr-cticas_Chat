import { MessagesSquare } from 'lucide-react';

export default function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark"><MessagesSquare aria-hidden="true" size={21} /></span>
      <span>LABORATORIO CHAT</span>
    </div>
  );
}
