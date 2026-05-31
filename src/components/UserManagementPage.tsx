import { useState } from "react";
import { initialUsers } from "../data/initialUsers";
import type { User } from "../types/user";
import DeleteConfirmModal from "./DeleteConfirmModal";
import UserList from "./UserList";

/**
 * Page state lives here. The modal is a sibling in React,
 * but its DOM is rendered under #modal-root thanks to the portal.
 */
const UserManagementPage = () => {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const handleDeleteClick = (user: User) => {
    setUserToDelete(user);
  };

  const handleConfirmDelete = () => {
    if (!userToDelete) return;
    setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
    setUserToDelete(null);
  };

  const handleCancelDelete = () => {
    setUserToDelete(null);
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>User Management</h1>
        <p className="page-subtitle">
          Click Delete to open a confirmation modal rendered with{" "}
          <code>createPortal</code> into <code>#modal-root</code>.
        </p>
      </header>

      <UserList users={users} onDeleteClick={handleDeleteClick} />

      <DeleteConfirmModal
        user={userToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default UserManagementPage;
