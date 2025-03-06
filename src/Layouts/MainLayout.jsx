import React from "react";
import Navbar from "../Shared/Navbar";
import { Outlet } from "react-router-dom";
import Testing from "../Shared/Testing";

const MainLayout = () => {
  return (
    <>
      <header>
        <Navbar></Navbar>
      </header>
      <Outlet></Outlet>
      <footer>
        {/* <Testing></Testing> */}
      </footer>
    </>
  );
};

export default MainLayout;
