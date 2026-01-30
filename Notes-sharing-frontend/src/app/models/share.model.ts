export interface Share {
  share_id: string;
  note_id: string;
  title: string;
  recipient_email: string;
  status: 'pending' | 'accepted' | 'rejected';
  owner_name: string;
  
}
