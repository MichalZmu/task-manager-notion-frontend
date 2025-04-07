export interface User {
    object: string;
    id: string;
  }
  
  export interface Parent {
    type: string;
    id: string;
  }
  
  export interface Properties {
    [key: string]: any; // Możesz dostosować do konkretnych właściwości
  }
  
  export interface NotionPage {
    object: string;
    id: string;
    created_time: string;
    last_edited_time: string;
    created_by: User;
    last_edited_by: User;
    cover: string | null;
    icon: string | null;
    parent: Parent;
    archived: boolean;
    in_trash: boolean;
    properties: Properties;
    url: string;
    public_url: string | null;
  }

  export interface NotionObject {
    results: NotionPage[]
  }

  export interface SortField {
    property: string; 
    direction: 'asc' | 'desc'
  }