#!/bin/bash

START_PACKAGE=${1:-"auth"}

node build/packages/${START_PACKAGE}-server/build start