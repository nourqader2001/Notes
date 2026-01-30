export interface NoteHistory {
  action: 'created' | 'updated' | 'deleted';
  old_title?: string;
  new_title?: string;
  old_content?: string;
  new_content?: string;
  user_name: string;
  user_email: string;
  timestamp: Date;
  changes?: any; 
}


export interface Note {
  id: string;
  title: string;
  content: string;

  // existing
  date?: Date;
  history?: NoteHistory[];

  createdAt?: Date;
  updatedAt?: Date;

  // sharing
  user_id?: string;
  permission?: 'edit' | 'view' | null;
  user_can_delete?: boolean;
  status?: string | null;
  owner_name?: string;
  share_id?: string | null;
  note_id?: string | null;
  shared_with_user_email?: string; 
  isFavorite?: boolean;
}


