import type { User } from "../types/user";

type UserListProps = {
  users: User[];
  onDeleteClick: (user: User) => void;
};

const UserList = ({ users, onDeleteClick }: UserListProps) => {
  if (users.length === 0) {
    return (
      <p className="empty-state">No users left. Refresh the page to reset.</p>
    );
  }

  return (
    <ul className="user-list">
      {users.map((user) => (
        <li key={user.id} className="user-row">
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-email">{user.email}</span>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDeleteClick(user)}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
};

export default UserList;
