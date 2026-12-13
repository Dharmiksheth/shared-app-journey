import { useParams } from "react-router-dom";
import CampaignCreate from "./CampaignCreate";

export default function CampaignEdit() {
  const { id } = useParams<{ id: string }>();
  return <CampaignCreate campaignId={id} />;
}
