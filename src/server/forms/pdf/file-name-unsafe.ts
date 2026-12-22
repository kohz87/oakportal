// The characters no file name keeps: < > : " / \ | ? *, control characters and text-direction marks (which can disguise an ending).
export const FILE_NAME_UNSAFE = /[<>:"/\\|?*\u0000-\u001F\u007F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
