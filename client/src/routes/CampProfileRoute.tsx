import { useParams } from 'react-router-dom';
import CampProfilePage from '../components/CampProfilePage';

export default function CampProfileRoute() {
  const { campId } = useParams<{ campId: string }>();
  return <CampProfilePage campId={campId ?? ''} />;
}
