let currentUser = null;

export function setUser(user) {
  currentUser = user;
  document.querySelectorAll(".header-user").forEach((element) => {
    element.textContent = user?.fullName ?? "";
  });
}

export function getUser() {
  return currentUser;
}
